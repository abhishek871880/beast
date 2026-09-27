        android.util.Log.i("BeastAgent","SERVICE_CREATE pid="+android.os.Process.myPid())
        val prefs=getSharedPreferences("beast",MODE_PRIVATE)
        val previousPid=prefs.getInt("service_pid",-1)
        if(previousPid>0 && previousPid!=android.os.Process.myPid()){
            prefs.edit().putString("last_service_event","process_recreated_previous_pid="+previousPid).putLong("last_service_event_at",System.currentTimeMillis()).apply()
            android.util.Log.w("BeastAgent","PROCESS_RECREATED previousPid="+previousPid+" currentPid="+android.os.Process.myPid())
        }
        prefs.edit().putLong("service_started_at",System.currentTimeMillis()).putInt("service_pid",android.os.Process.myPid()).apply()